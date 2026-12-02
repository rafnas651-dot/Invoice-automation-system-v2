
class Student:

    def __init__(self, name):
        self.name = name
        self.__grades = []

    def add_grade(self, grade):
        if 0 <= grade <= 100:
            self.__grades.append(grade)
        else:
            print("Invalid grade! Enter 0-100.")

    def get_grades(self):
        return self.__grades

    def average(self):
        if len(self.__grades) == 0:
            return 0

        return sum(self.__grades) / len(self.__grades)



class MasterStudent(Student):

    def __init__(self, name):
        super().__init__(name)
        self.thesis_grade = None

    def set_thesis_grade(self, grade):
        if 0 <= grade <= 100:
            self.thesis_grade = grade
        else:
            print("Invalid thesis grade!")

    def average(self):

        grades = self.get_grades()

        if self.thesis_grade is None:
            return super().average()

        total = sum(grades) + (self.thesis_grade * 2)
        count = len(grades) + 2

        return total / count



class ExchangeStudent(Student):

    def add_grade(self, grade):

        if 0 <= grade <= 10:
            super().add_grade(grade * 10)

        else:
            print("Exchange grade must be between 0 and 10!")




class Course:

    def __init__(self):
        self.students = []

    def add_student(self, student):
        self.students.append(student)

    def print_report(self):

        print("\n========== COURSE REPORT ==========")

        sorted_students = sorted(
            self.students,
            key=lambda student: student.average(),
            reverse=True
        )

        for student in sorted_students:
            print(
                f"Name: {student.name} | "
                f"Average: {student.average():.2f}"
            )

        print("===================================")

    def students_below(self, limit):

        return [
            student.name
            for student in self.students
            if student.average() < limit
        ]